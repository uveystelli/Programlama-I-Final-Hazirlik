#include <iostream>
using namespace std;

int kdvEkle(int fiyat)
{
    return fiyat + fiyat * 0.2;
}

int main()
{
    int a = kdvEkle(100);
    int b = kdvEkle(250);
    int c = kdvEkle(400);
    cout << a << " " << b << " " << c
        << endl;
    return 0;
}
