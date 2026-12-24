#include <iostream>
using namespace std;

int RakamToplami(int n)
{
    if (n < 10)
    {
        return n;
    }
    return n % 10 + RakamToplami(n / 10);
}
int main()
{
    cout << RakamToplami(305) << " " << RakamToplami(109);
    return 0;
}
